import { Duration, Stack, StackProps } from "aws-cdk-lib";
import { Alarm, ComparisonOperator, Metric } from "aws-cdk-lib/aws-cloudwatch";
import { Function as LambdaFunction } from "aws-cdk-lib/aws-lambda";
import { Topic } from "aws-cdk-lib/aws-sns";
import { SnsAction } from "aws-cdk-lib/aws-cloudwatch-actions";
import { Construct } from "constructs";

export type ObservabilityStackProps = StackProps & {
  readerLambda: LambdaFunction;
  adminLambda: LambdaFunction;
};

export class ObservabilityStack extends Stack {
  public readonly alarmTopic: Topic;

  constructor(scope: Construct, id: string, props: ObservabilityStackProps) {
    super(scope, id, props);

    this.alarmTopic = new Topic(this, "AlarmTopic", {
      topicName: "datagov-dap-accesshub-alarm-topic",
    });

    const readerErrors = new Metric({
      namespace: "AWS/Lambda",
      metricName: "Errors",
      dimensionsMap: { FunctionName: props.readerLambda.functionName },
      period: Duration.minutes(5),
      statistic: "sum",
    });

    const adminErrors = new Metric({
      namespace: "AWS/Lambda",
      metricName: "Errors",
      dimensionsMap: { FunctionName: props.adminLambda.functionName },
      period: Duration.minutes(5),
      statistic: "sum",
    });

    const readerAlarm = new Alarm(this, "ReaderLambdaErrors", {
      alarmName: "datagov-dap-accesshub-reader-errors-alarm",
      metric: readerErrors,
      threshold: 1,
      evaluationPeriods: 1,
      comparisonOperator: ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
    });

    const adminAlarm = new Alarm(this, "AdminLambdaErrors", {
      alarmName: "datagov-dap-accesshub-admin-errors-alarm",
      metric: adminErrors,
      threshold: 1,
      evaluationPeriods: 1,
      comparisonOperator: ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
    });

    readerAlarm.addAlarmAction(new SnsAction(this.alarmTopic));
    adminAlarm.addAlarmAction(new SnsAction(this.alarmTopic));
  }
}
